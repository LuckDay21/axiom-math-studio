/**
 * Axiom Math Engine - Recursive Descent Parser (AST Builder)
 *
 * Grammar (from lowest to highest precedence):
 *   Statement   -> IDENTIFIER '=' Expression | Expression
 *   Expression  -> Additive
 *   Additive    -> Multiplicative ( ('+' | '-') Multiplicative )*
 *   Multiplicative -> Unary ( ('*' | '/' | 'mod') Unary )*
 *   Unary       -> ('+' | '-') Unary | Power
 *   Power       -> Postfix ( '^' Unary )?        // Right-associative: 2^3^2 = 2^(3^2)
 *   Postfix     -> Primary ( '!' | '%' )*
 *   Primary     -> NUMBER
 *                | IDENTIFIER '(' ArgumentList? ')'
 *                | IDENTIFIER
 *                | '(' Expression ')'
 */

import { TokenType, MathSyntaxError, BUILTIN_FUNCTIONS } from './tokenizer.js';

export class Parser {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
  }

  peek(offset = 0) {
    return this.tokens[this.pos + offset] || this.tokens[this.tokens.length - 1];
  }

  consume(expectedType, errorMessage) {
    const token = this.peek();
    if (expectedType && token.type !== expectedType) {
      throw new MathSyntaxError(
        errorMessage || `Expected ${expectedType} but found "${token.raw || 'end of input'}"`,
        token.position
      );
    }
    this.pos++;
    return token;
  }

  parse() {
    if (this.peek().type === TokenType.EOF) {
      return null;
    }

    const ast = this.parseStatement();

    if (this.peek().type !== TokenType.EOF) {
      const unexpected = this.peek();
      throw new MathSyntaxError(
        `Unexpected token "${unexpected.raw}"`,
        unexpected.position
      );
    }

    return ast;
  }

  parseStatement() {
    // Variable assignment: `x = 10 + 5`
    if (
      this.peek().type === TokenType.IDENTIFIER &&
      this.peek(1).type === TokenType.ASSIGN
    ) {
      const ident = this.consume(TokenType.IDENTIFIER);
      this.consume(TokenType.ASSIGN);
      const value = this.parseExpression();
      return {
        type: 'Assignment',
        name: ident.value,
        value,
      };
    }

    return this.parseExpression();
  }

  parseExpression() {
    return this.parseAdditive();
  }

  parseAdditive() {
    let left = this.parseMultiplicative();

    while (
      this.peek().type === TokenType.OPERATOR &&
      (this.peek().value === '+' || this.peek().value === '-')
    ) {
      const op = this.consume(TokenType.OPERATOR).value;
      const right = this.parseMultiplicative();
      left = { type: 'BinaryOp', operator: op, left, right };
    }

    return left;
  }

  parseMultiplicative() {
    let left = this.parseUnary();

    while (
      this.peek().type === TokenType.OPERATOR &&
      (this.peek().value === '*' ||
        this.peek().value === '/' ||
        this.peek().value === 'mod')
    ) {
      const op = this.consume(TokenType.OPERATOR).value;
      const right = this.parseUnary();
      left = { type: 'BinaryOp', operator: op, left, right };
    }

    return left;
  }

  parseUnary() {
    if (
      this.peek().type === TokenType.OPERATOR &&
      (this.peek().value === '+' || this.peek().value === '-')
    ) {
      const op = this.consume(TokenType.OPERATOR).value;
      const operand = this.parseUnary();
      return { type: 'UnaryOp', operator: op, operand };
    }

    return this.parsePower();
  }

  parsePower() {
    let base = this.parsePostfix();

    if (this.peek().type === TokenType.OPERATOR && this.peek().value === '^') {
      this.consume(TokenType.OPERATOR);
      // Right-associative and allows unary minus in exponent: `2^-3`
      const exponent = this.parseUnary();
      return { type: 'BinaryOp', operator: '^', left: base, right: exponent };
    }

    return base;
  }

  parsePostfix() {
    let node = this.parsePrimary();

    while (
      this.peek().type === TokenType.OPERATOR &&
      (this.peek().value === '!' || this.peek().value === '%')
    ) {
      const op = this.consume(TokenType.OPERATOR).value;
      node = { type: 'PostfixOp', operator: op, operand: node };
    }

    return node;
  }

  parsePrimary() {
    const token = this.peek();

    if (token.type === TokenType.NUMBER) {
      this.consume(TokenType.NUMBER);
      return { type: 'NumberLiteral', value: token.value };
    }

    if (token.type === TokenType.IDENTIFIER) {
      this.consume(TokenType.IDENTIFIER);
      const lower = token.value.toLowerCase();

      // Function call: `sin(x)` or `max(2, 5)`
      if (this.peek().type === TokenType.LPAREN && BUILTIN_FUNCTIONS.has(lower)) {
        this.consume(TokenType.LPAREN);
        const args = [];

        if (this.peek().type !== TokenType.RPAREN) {
          args.push(this.parseExpression());
          while (this.peek().type === TokenType.COMMA) {
            this.consume(TokenType.COMMA);
            args.push(this.parseExpression());
          }
        }

        // Auto-close missing trailing parenthesis at EOF for graceful live evaluation
        if (this.peek().type === TokenType.RPAREN) {
          this.consume(TokenType.RPAREN);
        } else if (this.peek().type !== TokenType.EOF) {
          throw new MathSyntaxError('Expected closing parenthesis ")"', this.peek().position);
        }

        return { type: 'FunctionCall', name: lower, args };
      }

      return { type: 'Identifier', name: token.value };
    }

    if (token.type === TokenType.LPAREN) {
      this.consume(TokenType.LPAREN);
      const expr = this.parseExpression();

      // Gracefully auto-close at EOF for live previews, otherwise require ')'
      if (this.peek().type === TokenType.RPAREN) {
        this.consume(TokenType.RPAREN);
      } else if (this.peek().type !== TokenType.EOF) {
        throw new MathSyntaxError('Expected closing parenthesis ")"', this.peek().position);
      }

      return expr;
    }

    throw new MathSyntaxError(
      `Unexpected "${token.raw || 'end of expression'}"`,
      token.position
    );
  }
}

export function parseTokens(tokens) {
  const parser = new Parser(tokens);
  return parser.parse();
}
